SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[Defect] (
    [Defect] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Name] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Process] smallint NULL,
    [SortSeq] smallint NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_Defect] PRIMARY KEY CLUSTERED ([Defect] ASC)
);
GO
