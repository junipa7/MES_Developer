SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[BillOfMaterial] (
    [Management] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Seq] smallint NOT NULL,
    [Level] smallint NOT NULL,
    [Parents] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Material] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Process] smallint NOT NULL,
    [Qty] smallint NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_BillOfMaterial] PRIMARY KEY CLUSTERED ([Management] ASC, [Seq] ASC)
);
GO
