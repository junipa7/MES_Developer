SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[ProcessResult] (
    [Lot] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Seq] smallint NOT NULL,
    [RoutingNo] int NOT NULL,
    [Process] smallint NOT NULL,
    [RepeatSeq] smallint NOT NULL,
    [Work] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [PlanTime] datetime NOT NULL,
    [InputTime] datetime NOT NULL,
    [FinishTime] datetime NOT NULL,
    [InputQty] int NOT NULL,
    [DefectQty] int NOT NULL,
    [ResultQty] int NOT NULL,
    [Machine] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [StopTime] int NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_LotProcess] PRIMARY KEY CLUSTERED ([Lot] ASC, [Seq] ASC)
);
GO
CREATE NONCLUSTERED INDEX [IX_ProcessResult_FinishTime_InputTime] ON [dbo].[ProcessResult] ([FinishTime] ASC, [Work] ASC, [InputTime] ASC) WITH (FILLFACTOR = 70);
GO
CREATE NONCLUSTERED INDEX [IX_ProcessResult_Lot_RoutingSeq_RepeatSeq] ON [dbo].[ProcessResult] ([Lot] ASC, [RoutingNo] ASC, [RepeatSeq] ASC) WITH (FILLFACTOR = 70);
GO
